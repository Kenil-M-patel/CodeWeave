import * as path from 'node:path';
import type { ScanResult, ScannerConfig, SourceFileMetadata } from './scanner.types.ts';
import { RepositoryValidator } from './repository-validator.ts';
import { FileDiscovery } from './file-discovery.ts';
import { IgnoreFilter } from './ignore-filter.ts';
import { MetadataCollector } from './metadata-collector.ts';
import { WorkspaceDetector } from './workspace-detector.ts';

export class RepositoryScanner {
  private config?: ScannerConfig;
  private validator: RepositoryValidator;
  private discovery: FileDiscovery;
  private metadataCollector: MetadataCollector;
  private workspaceDetector: WorkspaceDetector;

  constructor(
    config?: ScannerConfig,
    validator?: RepositoryValidator,
    discovery?: FileDiscovery,
    metadataCollector?: MetadataCollector,
    workspaceDetector?: WorkspaceDetector
  ) {
    this.config = config;
    this.validator = validator ?? new RepositoryValidator();
    this.discovery = discovery ?? new FileDiscovery();
    this.metadataCollector = metadataCollector ?? new MetadataCollector({ maxFileSizeBytes: config?.maxFileSizeBytes });
    this.workspaceDetector = workspaceDetector ?? new WorkspaceDetector();
  }

  async scan(repositoryPath: string, signal?: AbortSignal): Promise<ScanResult> {
    const startTime = Date.now();

    // 1. Validate root path
    const validation = await this.validator.validate(repositoryPath);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const canonicalRoot = validation.normalizedPath;
    const repoName = path.basename(canonicalRoot);

    // 2. Initialize ignore filter (.gitignore + default excludes)
    const ignoreFilter = new IgnoreFilter(canonicalRoot, {
      respectGitIgnore: this.config?.respectGitIgnore ?? true,
      customExcludes: this.config?.exclude
    });
    await ignoreFilter.initialize();

    // 3. Discover files with DFS pruning on the fly
    const discoveryResult = await this.discovery.discover(
      canonicalRoot,
      {
        followSymlinks: false,
        isExcluded: (fullPath, isDir) => ignoreFilter.isExcluded(fullPath, isDir)
      },
      signal
    );

    // 4. Collect real metadata (file size, extension)
    const files: SourceFileMetadata[] = [];
    for (const filePath of discoveryResult.files) {
      const meta = await this.metadataCollector.collect(filePath, canonicalRoot);
      if (meta.metadata && !meta.isOverLimit) {
        files.push(meta.metadata);
      }
    }

    // 5. Detect workspaces
    const workspaces = await this.workspaceDetector.detect(canonicalRoot);
    const isMonorepo = workspaces.length > 1;

    const durationMs = Date.now() - startTime;

    return {
      repository: {
        rootPath: canonicalRoot,
        name: repoName,
        isMonorepo,
        packageManager: isMonorepo ? 'pnpm' : undefined
      },
      files,
      workspaces,
      statistics: {
        totalFiles: files.length,
        eligibleFiles: files.length,
        ignoredFiles: 0,
        durationMs
      }
    };
  }
}
